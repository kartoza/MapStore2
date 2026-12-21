/*
 * Copyright 2024, GeoSolutions Sas.
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React, { forwardRef, useState } from 'react';
import moment from 'moment';
import castArray from 'lodash/castArray';
import { isObject } from 'lodash';
import { Glyphicon } from 'react-bootstrap';

import Message from '../../../components/I18N/Message';
import Button from '../../../components/layout/Button';
import Spinner from '../../../components/layout/Spinner';
import ResourceStatus from './ResourceStatus';
import ResourceCardActionButtons from './ResourceCardActionButtons';
import ALink from './ALink';
import FlexBox from '../../../components/layout/FlexBox';
import Text from '../../../components/layout/Text';
import tooltip from '../../../components/misc/enhancers/tooltip';
import HtmlRenderer from '../../../components/misc/HtmlRenderer';
import { getTagColorVariables } from '../../../utils/ResourcesFiltersUtils';
import { replaceResourcePaths, getResourceInfo, getResourceStatus } from '../../../utils/ResourcesUtils';
const ButtonWithTooltip = tooltip(Button);

const ResourceCardButton = ({
    glyph,
    iconType,
    labelId,
    onClick,
    square,
    variant,
    borderTransparent,
    loading,
    ...props
}) => {
    function handleOnClick(event) {
        event.stopPropagation();
        if (onClick) {
            onClick(event);
        }
    }
    return (
        <ButtonWithTooltip
            variant={variant}
            square={square}
            borderTransparent={borderTransparent}
            {...props}
            tooltipId={square && labelId ? labelId : null}
            onClick={handleOnClick}
        >
            {!loading && glyph ? <><Glyphicon glyph={glyph}/></> : null}
            {!loading && glyph && labelId ? ' ' : null}
            {!loading && labelId && !square ? <Message msgId={labelId} /> : null}
            {loading ? <Spinner /> : null}
        </ButtonWithTooltip>
    );
};

// tooltip-enhanced component
const FlexBoxWithTooltip = tooltip(FlexBox);

const ResourceCardWrapper = ({
    children,
    viewerUrl,
    readOnly,
    resource,
    active,
    interactive,
    columns,
    metadata,
    layoutCardsStyle,
    query,
    target,
    ...props
}) => {
    const showViewerLink = !!(!readOnly && viewerUrl);
    const status = getResourceStatus(resource);

    const hasCardTooltip = !!status.cardTooltipId;
    const CardWrapper = hasCardTooltip ? FlexBoxWithTooltip : FlexBox;
    const tooltipProps = hasCardTooltip ? {
        tooltipId: status.cardTooltipId
    } : {};

    // Use cardClassNames from status or fallback to empty array
    const cardClassNames = status.cardClassNames || [];

    return (
        <CardWrapper
            column
            classNames={[
                '_relative',
                '_interactive',
                ...(active ? ['_active'] : []),
                ...cardClassNames
            ]}
            {...tooltipProps}
            {...props}
        >
            {showViewerLink ? (
                <a
                    className="_absolute _fill"
                    href={viewerUrl}
                    {...target && {target}}
                />
            ) : null}
            {children}
        </CardWrapper>
    );
};

// replaces ${property} placeholders of the href template using the value object
const replaceHrefTemplate = (value, template) => Object.keys(value || {}).reduce(
    (str, key) => str.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), value[key] ?? ''),
    template
);

const ResourceCardMetadataValue = tooltip(({
    value,
    entry,
    readOnly,
    formatHref,
    query,
    ...props
}) => {

    const getFilterActiveClassName = (filter, val) => {
        const filters = castArray(query[filter] || []);
        return filters.includes(val) ? ' active' : '';
    };

    const getProperties = () => {
        if (isObject(value)) {
            const itemValue = value[entry.itemValue];
            const itemLabel = entry.itemLabel ? value[entry.itemLabel] : null;
            return {
                value: itemValue,
                label: itemLabel || itemValue || '',
                color: value[entry.itemColor],
                selected: !!value?.[entry.itemSelected]
            };
        }
        return {
            value,
            label: value
        };
    };

    const properties = getProperties();

    if (entry.type === 'html' && properties.value) {
        return (
            <HtmlRenderer
                {...props}
                html={properties.value}
                style={{}}
            />
        );
    }

    if (entry.onClick) {
        return (
            <Button
                {...props}
                className={`ms-tag ms-resource-card-tag-button${properties.selected ? ' selected' : ''}`}
                style={getTagColorVariables(properties.color)}
                title={properties.label}
                onClick={(event) => {
                    event.stopPropagation();
                    entry.onClick(properties.value, event);
                }}
            >
                {properties.label}
            </Button>
        );
    }

    return (
        <ALink
            {...props}
            className={`ms-${entry.type || 'string'}${getFilterActiveClassName(entry.filter, properties.value)}`}
            style={getTagColorVariables(properties.color)}
            fallbackComponent={entry.type === 'tag' ? 'span' : undefined}
            readOnly={readOnly}
            href={entry.href && isObject(value)
                ? replaceHrefTemplate(value, entry.href)
                : entry.filter ? formatHref({
                    query: {
                        [entry.filter]: properties.value
                    }
                }) : undefined}
        >
            {entry.type === 'date' && entry.format && properties.value
                ? moment(properties.value).format(entry.format)
                : properties.label}
        </ALink>
    );
});

const ResourceCardMetadataEntry = ({
    entry,
    value,
    formatHref,
    readOnly,
    query,
    column,
    ...props
}) => {
    // Use a plain div for html entries so block-level markup is legal;
    // Text renders a <span> which cannot host block-level HTML.
    const isHtml = entry.type === 'html';
    const Wrapper = isHtml ? 'div' : Text;
    const wrapperProps = isHtml ? {} : { fontSize: 'sm', ellipsis: !entry.showFullContent };
    return (
        <Wrapper
            key={entry.path}
            style={column?.width ? { width: `${column.width}%` } : {}}
            {...wrapperProps}
            {...(entry.className && { className: entry.className })}
            {...props}
        >
            {!isHtml && (entry.image?.value
                ? <><img className="ms-resource-icon-logo" src={entry.image.value} />{' '}</>
                : entry.icon
                    ? <><Glyphicon {...entry.icon}/>{' '}</>
                    : null)}
            {entry.prefixId && (!Array.isArray(value) || value.length > 0) ? <><Message msgId={entry.prefixId} />{' '}</> : null}
            {Array.isArray(value)
                ? value.map((val, idx) => {
                    return (<React.Fragment key={idx}>
                        {idx > 0 && entry.separator ? entry.separator : null}
                        <ResourceCardMetadataValue value={val} entry={entry} tooltipId={entry.tooltipId} formatHref={formatHref} readOnly={readOnly} query={query}/>
                    </React.Fragment>);
                })
                : value !== undefined
                    ? <ResourceCardMetadataValue value={value} entry={entry} tooltipId={entry.tooltipId} formatHref={formatHref} readOnly={readOnly} query={query}/>
                    : entry?.noDataLabelId
                        ? <Message msgId={entry.noDataLabelId} />
                        : null}
        </Wrapper>
    );
};

const ResourceCardImage = ({
    icon,
    src,
    className
}) => {
    const [imgError, setImgError] = useState(false);
    return (imgError || !src) ? (
        <FlexBox
            className={className}
            centerChildren
            classNames={['pointer_events_none']}
        >
            <Text fontSize="xxl">
                <Glyphicon {...icon} />
            </Text>
        </FlexBox>
    ) : (
        <img
            className={className}
            src={src}
            onError={() => setImgError(true)}
        />
    );
};

const hasMetadataValue = (value) => Array.isArray(value) ? value.length > 0 : !!value;

// groups consecutive entries with the same `row` property, so they are shown in one line
const groupMetadataRows = (entries) => entries.reduce((rows, entry) => {
    const lastRow = rows[rows.length - 1];
    if (entry.row && lastRow?.row === entry.row) {
        lastRow.entries.push(entry);
        return rows;
    }
    return [...rows, { row: entry.row, entries: [entry] }];
}, []);

const ResourceCardGridBody = ({
    icon,
    loading,
    metadata,
    resource,
    formatHref,
    readOnly,
    query,
    viewerUrl,
    buttons,
    statusItems,
    options,
    thumbnailUrl,
    hideThumbnail,
    target
}) => {

    const headerEntry = metadata.find(entry => entry?.target === 'header');
    const footerEntry = metadata.find(entry => entry?.target === 'footer');
    return (
        <FlexBox.Fill className="ms-resource-card-body" flexBox column>
            {!hideThumbnail ? <ResourceCardImage
                className="ms-resource-card-img ms-image-colors"
                src={thumbnailUrl}
                icon={icon}
            /> : null}
            <FlexBox.Fill
                flexBox
                column
                gap="sm"
                classNames={['_padding-sm']}
            >
                <FlexBox className="ms-resource-card-body-header" gap="sm" centerChildrenVertically>
                    <FlexBox.Fill flexBox>
                        <Text fontSize="md" ellipsis={!headerEntry.showFullContent}>
                            {((icon || headerEntry?.icon) && !loading) && (
                                <><Glyphicon {...(icon || headerEntry?.icon)} />{' '}</>
                            )}
                            {(loading) && <><Spinner />{' '}</>}
                            {headerEntry?.path ? <ResourceCardMetadataValue
                                entry={headerEntry}
                                value={headerEntry.value}
                                formatHref={formatHref}
                                readOnly={readOnly}
                                query={query}
                            /> : null}
                        </Text>
                    </FlexBox.Fill>
                    <ResourceStatus statusItems={statusItems} />
                </FlexBox>
                {groupMetadataRows(metadata.filter(entry => entry && !['header', 'footer'].includes(entry.target))).map(({ row, entries }) => {
                    if (row) {
                        const rowEntries = entries.filter(entry => hasMetadataValue(entry.value));
                        if (!rowEntries.length) {
                            return null;
                        }
                        return (
                            <Text
                                key={`row-${row}`}
                                fontSize="sm"
                                className={`ms-resource-card-row ms-resource-card-row-${row}`}
                            >
                                {rowEntries.map((entry, idx) => (
                                    <React.Fragment key={entry.path}>
                                        {idx > 0 ? ' ' : null}
                                        <ResourceCardMetadataEntry
                                            entry={entry}
                                            value={entry.value}
                                            formatHref={formatHref}
                                            readOnly={readOnly}
                                            query={query}
                                            component="span"
                                            ellipsis={false}
                                        />
                                    </React.Fragment>
                                ))}
                            </Text>
                        );
                    }
                    const [entry] = entries;
                    const value = entry.value;
                    if (!value) {
                        return null;
                    }
                    return (
                        <ResourceCardMetadataEntry
                            key={entry.path}
                            entry={entry}
                            value={value}
                            formatHref={formatHref}
                            readOnly={readOnly}
                            query={query}
                        />
                    );
                })}
                <FlexBox className="ms-resource-card-body-footer" gap="sm" centerChildrenVertically>
                    <FlexBox.Fill flexBox>
                        {footerEntry?.path ? <ResourceCardMetadataEntry
                            entry={footerEntry}
                            value={footerEntry.value}
                            formatHref={formatHref}
                            readOnly={readOnly}
                            query={query}
                        /> : null}
                    </FlexBox.Fill>
                    <FlexBox className="ms-resource-card-buttons" classNames={['_relative']} gap="xs">
                        {buttons.map(({ Component, name }) => {
                            return (
                                <Component
                                    key={name}
                                    resource={resource}
                                    viewerUrl={viewerUrl}
                                    component={ResourceCardButton}
                                    readOnly={readOnly}
                                    target={target}
                                />
                            );
                        })}
                    </FlexBox>
                </FlexBox>
            </FlexBox.Fill>
            {!readOnly && options?.length > 0
                ? (
                    <ResourceCardActionButtons
                        resource={resource}
                        viewerUrl={viewerUrl}
                        options={options}
                        readOnly={readOnly}
                        target={target}
                        className="_absolute _margin-sm _corner-tr"
                    />
                )
                : null}
        </FlexBox.Fill>
    );
};

const ResourceCardListBody = ({
    icon,
    loading,
    metadata,
    resource,
    formatHref,
    readOnly,
    query,
    viewerUrl,
    options: optionsProp,
    buttons,
    columns,
    target
}) => {
    const options = [
        ...(buttons || []),
        ...(optionsProp || [])
    ];
    return (
        <FlexBox className="ms-resource-card-body" centerChildrenVertically>
            <div className="ms-resource-card-limit">
                {(icon && !loading) && (
                    <Glyphicon {...icon} />
                )}
                {(loading) && <><Spinner />{' '}</>}
            </div>
            <FlexBox.Fill flexBox centerChildrenVertically>
                {metadata.map((entry) => {
                    const value = entry.value;
                    const column = columns.find(col => col.path === entry.path);
                    return (
                        <ResourceCardMetadataEntry
                            key={entry.path}
                            entry={entry}
                            value={value}
                            column={column}
                            formatHref={formatHref}
                            readOnly={readOnly}
                            query={query}
                            classNames={['_padding-sm']}
                        />
                    );
                })}
            </FlexBox.Fill>
            <div className="ms-resource-card-limit">
                {!readOnly && options?.length > 0
                    ? (
                        <ResourceCardActionButtons
                            resource={resource}
                            viewerUrl={viewerUrl}
                            options={options}
                            readOnly={readOnly}
                            target={target}
                        />
                    )
                    : null}
            </div>
        </FlexBox>
    );
};

const cardBody = {
    grid: ResourceCardGridBody,
    list: ResourceCardListBody
};

const ResourceCard = forwardRef(({
    data,
    active,
    options = [],
    layoutCardsStyle,
    readOnly,
    className,
    loading,
    statusItems,
    buttons = [],
    component,
    query = {},
    metadata = [],
    columns = [],
    formatHref,
    onClick,
    hideThumbnail,
    target
}, ref) => {

    const resource = data;
    const {
        icon,
        viewerUrl,
        thumbnailUrl
    } = getResourceInfo(resource);

    const CardComponent = component || ResourceCardWrapper;
    const CardBody = cardBody[layoutCardsStyle];
    return (
        <CardComponent
            ref={ref}
            resource={resource}
            viewerUrl={viewerUrl}
            readOnly={readOnly}
            active={active}
            interactive={!readOnly}
            layoutCardsStyle={layoutCardsStyle}
            className={`ms-resource-card ms-resource-card-type-${layoutCardsStyle} ms-main-colors${className ? ` ${className}` : ''}`}
            onClick={onClick}
            columns={columns}
            metadata={metadata}
            query={query}
            target={target}
        >
            {CardBody ? <CardBody
                icon={icon}
                loading={loading}
                metadata={replaceResourcePaths(metadata, resource)}
                resource={resource}
                formatHref={formatHref}
                readOnly={readOnly}
                query={query}
                viewerUrl={viewerUrl}
                buttons={buttons}
                statusItems={statusItems}
                options={options}
                columns={columns}
                thumbnailUrl={thumbnailUrl}
                hideThumbnail={hideThumbnail}
                target={target}
            /> : null}
        </CardComponent>
    );
});

ResourceCard.defaultProps = {
    links: [],
    theme: 'light',
    formatHref: () => '#',
    featured: false
};

export default ResourceCard;
